import type {
  ArchiveDiaryDayRequest,
  ConsumeFridgeItemRequest,
  CreateDiaryEntryRequest,
  CreateFoodTemplateRequest,
  CreateFridgeItemRequest,
  DiaryDayDto,
  ExportBundleDto,
  FoodTemplateDto,
  FridgeItemDto,
  FridgeSettingsDto,
  FridgeSummaryDto,
  HealthResponseDto,
  UpdateFoodTemplateRequest,
  UpdateFridgeItemRequest,
} from '~/types/api'
import type { ApiMode, FridgeFormPrefill, FridgeItemView } from '~/types/domain'
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '~/config/constants'
import { resolveFoodRepository } from '~/services/food'
import {
  calcDaysLeft,
  calcExpiryStatus,
  calcFreshnessProgress,
  formatExpiryLabel,
  toLocalDateString,
} from '~/utils/expiry'
import { calcRemainingValue, calcTotalNutrition } from '~/utils/nutrition'
import { formatUnitPrice } from '~/utils/format'

interface StoredApiConfig {
  mode: ApiMode
  apiBase: string
}

export function useFridge() {
  const runtimeConfig = useRuntimeConfig()
  const toasts = useToasts()

  const defaultMode: ApiMode = runtimeConfig.public.apiMode === 'http' ? 'http' : 'mock'
  const defaultApiBase = String(runtimeConfig.public.apiBase || '/api/v1')

  const apiMode = useState<ApiMode>('l4d.apiMode', () => defaultMode)
  const apiBase = useState<string>('l4d.apiBase', () => defaultApiBase)

  const items = useState<FridgeItemDto[]>('l4d.items', () => [])
  const templates = useState<FoodTemplateDto[]>('l4d.templates', () => [])
  const settings = useState<FridgeSettingsDto>('l4d.settings', () => ({ ...DEFAULT_SETTINGS }))
  const currentDiaryDate = useState<string>('l4d.diaryDate', () => toLocalDateString())
  const currentDiaryDay = useState<DiaryDayDto | null>('l4d.diaryDay', () => null)
  const diaryHistory = useState<DiaryDayDto[]>('l4d.diaryHistory', () => [])

  const loading = useState<boolean>('l4d.loading', () => false)
  const saving = useState<boolean>('l4d.saving', () => false)
  const error = useState<string | null>('l4d.error', () => null)
  const initialized = useState<boolean>('l4d.initialized', () => false)
  const apiConfigLoaded = useState<boolean>('l4d.apiConfigLoaded', () => false)

  // Глобальное состояние модалки добавления/редактирования продукта
  const itemModalOpen = useState<boolean>('l4d.itemModalOpen', () => false)
  const editingItem = useState<FridgeItemDto | null>('l4d.editingItem', () => null)
  const itemPrefill = useState<FridgeFormPrefill | null>('l4d.itemPrefill', () => null)

  function getRepository() {
    return resolveFoodRepository({
      mode: apiMode.value,
      apiBase: apiBase.value,
      // Задел под JWT-авторизацию (Spring Security):
      // getAccessToken: () => authToken.value,
    })
  }

  function loadApiConfigOverride() {
    if (!import.meta.client || apiConfigLoaded.value) return
    apiConfigLoaded.value = true
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.API_CONFIG_OVERRIDE)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<StoredApiConfig>
      if (parsed.mode === 'mock' || parsed.mode === 'http') {
        apiMode.value = parsed.mode
      }
      if (typeof parsed.apiBase === 'string' && parsed.apiBase.trim()) {
        apiBase.value = parsed.apiBase.trim()
      }
    }
    catch {
      // игнорируем повреждённый JSON
    }
  }

  const enrichedItems = computed<FridgeItemView[]>(() => {
    const s = settings.value
    return items.value.map((item) => {
      const daysLeft = calcDaysLeft(item.expiresAt)
      const status = calcExpiryStatus(daysLeft, s)
      const statusLabel = formatExpiryLabel(daysLeft, status)
      const freshnessProgress = calcFreshnessProgress(item.purchasedAt, item.expiresAt, daysLeft)
      const totalNutrition = calcTotalNutrition(item.quantity, item.unit, item.nutritionBasis, item.nutrition)
      const remainingValue = calcRemainingValue(item)
      const unitPriceLabel = formatUnitPrice(item.price, item.initialQuantity || item.quantity, item.unit, item.currency || s.currency)

      return {
        ...item,
        daysLeft,
        status,
        statusLabel,
        freshnessProgress,
        totalNutrition,
        remainingValue,
        unitPriceLabel,
      }
    })
  })

  const summary = computed<FridgeSummaryDto>(() => {
    let expiredCount = 0
    let expiringSoonCount = 0
    let freshCount = 0
    let totalValue = 0
    let atRiskValue = 0
    let totalCaloriesKcal = 0
    let totalProteinG = 0
    let totalFatG = 0
    let totalCarbsG = 0

    for (const item of enrichedItems.value) {
      totalValue += item.remainingValue
      if (item.status === 'EXPIRED') {
        expiredCount += 1
        atRiskValue += item.remainingValue
      }
      else if (item.status === 'EXPIRING_SOON') {
        expiringSoonCount += 1
        atRiskValue += item.remainingValue
      }
      else {
        freshCount += 1
      }
      totalCaloriesKcal += item.totalNutrition.caloriesKcal
      totalProteinG += item.totalNutrition.proteinG
      totalFatG += item.totalNutrition.fatG
      totalCarbsG += item.totalNutrition.carbsG
    }

    return {
      totalItems: enrichedItems.value.length,
      expiredCount,
      expiringSoonCount,
      freshCount,
      totalValue: Math.round(totalValue * 100) / 100,
      atRiskValue: Math.round(atRiskValue * 100) / 100,
      totalCaloriesKcal: Math.round(totalCaloriesKcal),
      totalProteinG: Math.round(totalProteinG * 10) / 10,
      totalFatG: Math.round(totalFatG * 10) / 10,
      totalCarbsG: Math.round(totalCarbsG * 10) / 10,
      currency: settings.value.currency,
    }
  })

  async function loadAll(force = false) {
    loadApiConfigOverride()
    if (initialized.value && !force) return

    loading.value = true
    error.value = null
    const repo = getRepository()
    try {
      const [loadedSettings, loadedTemplates, loadedItems] = await Promise.all([
        repo.getSettings(),
        repo.listTemplates(),
        repo.listItems(),
      ])
      settings.value = loadedSettings
      templates.value = loadedTemplates
      items.value = loadedItems
      initialized.value = true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось загрузить данные'
      error.value = msg
      toasts.error('Ошибка загрузки', msg)
    }
    finally {
      loading.value = false
    }
  }

  async function refreshTemplates() {
    templates.value = await getRepository().listTemplates()
  }

  async function createItem(payload: CreateFridgeItemRequest): Promise<FridgeItemDto | null> {
    saving.value = true
    error.value = null
    try {
      const created = await getRepository().createItem(payload)
      items.value = [created, ...items.value.filter(i => i.id !== created.id)]
      if (payload.saveAsTemplate !== false) {
        await refreshTemplates()
      }
      toasts.success(
        'Продукт добавлен',
        payload.saveAsTemplate !== false
          ? `${created.name} · КБЖУ и цена сохранены в каталог`
          : created.name,
      )
      return created
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось добавить продукт'
      error.value = msg
      toasts.error('Ошибка сохранения', msg)
      return null
    }
    finally {
      saving.value = false
    }
  }

  async function updateItem(id: string, payload: UpdateFridgeItemRequest): Promise<FridgeItemDto | null> {
    saving.value = true
    error.value = null
    try {
      const updated = await getRepository().updateItem(id, payload)
      items.value = items.value.map(i => (i.id === id ? updated : i))
      if (payload.saveAsTemplate) {
        await refreshTemplates()
      }
      toasts.success('Изменения сохранены', updated.name)
      return updated
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось обновить продукт'
      error.value = msg
      toasts.error('Ошибка обновления', msg)
      return null
    }
    finally {
      saving.value = false
    }
  }

  async function consumeItem(id: string, payload: ConsumeFridgeItemRequest): Promise<boolean> {
    const existing = items.value.find(i => i.id === id)
    if (!existing) return false
    saving.value = true
    try {
      const updated = await getRepository().consumeItem(id, payload)
      if (!updated) {
        items.value = items.value.filter(i => i.id !== id)
        toasts.info(
          payload.reason === 'EATEN' ? 'Полностью съедено' : 'Списано из холодильника',
          existing.name,
        )
      }
      else {
        items.value = items.value.map(i => (i.id === id ? updated : i))
      }
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось обновить количество'
      toasts.error('Ошибка операции', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function deleteItem(id: string): Promise<boolean> {
    const existing = items.value.find(i => i.id === id)
    saving.value = true
    try {
      await getRepository().deleteItem(id)
      items.value = items.value.filter(i => i.id !== id)
      toasts.info('Продукт удалён', existing?.name)
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось удалить продукт'
      toasts.error('Ошибка удаления', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function createTemplate(payload: CreateFoodTemplateRequest): Promise<FoodTemplateDto | null> {
    saving.value = true
    try {
      const created = await getRepository().createTemplate(payload)
      templates.value = [created, ...templates.value]
      toasts.success('Добавлено в каталог', created.name)
      return created
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось создать шаблон'
      toasts.error('Ошибка сохранения', msg)
      return null
    }
    finally {
      saving.value = false
    }
  }

  async function updateTemplate(id: string, payload: UpdateFoodTemplateRequest): Promise<FoodTemplateDto | null> {
    saving.value = true
    try {
      const updated = await getRepository().updateTemplate(id, payload)
      templates.value = templates.value.map(t => (t.id === id ? updated : t))
      toasts.success('Шаблон обновлён', updated.name)
      return updated
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось обновить шаблон'
      toasts.error('Ошибка обновления', msg)
      return null
    }
    finally {
      saving.value = false
    }
  }

  async function deleteTemplate(id: string): Promise<boolean> {
    const existing = templates.value.find(t => t.id === id)
    saving.value = true
    try {
      await getRepository().deleteTemplate(id)
      templates.value = templates.value.filter(t => t.id !== id)
      toasts.info('Удалено из каталога', existing?.name)
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось удалить шаблон'
      toasts.error('Ошибка удаления', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function updateSettings(payload: FridgeSettingsDto): Promise<boolean> {
    saving.value = true
    try {
      const saved = await getRepository().updateSettings(payload)
      settings.value = saved
      if (currentDiaryDay.value && currentDiaryDay.value.status === 'OPEN') {
        await loadDiaryDay(currentDiaryDate.value)
      }
      toasts.success('Настройки сохранены')
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось сохранить настройки'
      toasts.error('Ошибка сохранения', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  // ---- Дневник калорий и архив ----

  async function loadDiaryDay(date?: string) {
    loadApiConfigOverride()
    const targetDate = date || currentDiaryDate.value || toLocalDateString()
    currentDiaryDate.value = targetDate
    try {
      currentDiaryDay.value = await getRepository().getDiaryDay(targetDate)
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось загрузить дневник за день'
      toasts.error('Ошибка дневника', msg)
    }
  }

  async function loadDiaryHistory() {
    loadApiConfigOverride()
    try {
      diaryHistory.value = await getRepository().listDiaryHistory()
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось загрузить историю'
      toasts.error('Ошибка истории', msg)
    }
  }

  async function addDiaryEntry(date: string, payload: CreateDiaryEntryRequest): Promise<boolean> {
    saving.value = true
    try {
      const updated = await getRepository().addDiaryEntry(date, payload)
      if (date === currentDiaryDate.value) {
        currentDiaryDay.value = updated
      }
      if (payload.deductFromFridge && payload.fridgeItemId) {
        items.value = await getRepository().listItems()
      }
      toasts.success(
        'Запись добавлена в дневник',
        payload.deductFromFridge ? `${payload.name} · списано из холодильника` : payload.name,
      )
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось добавить приём пищи'
      toasts.error('Ошибка сохранения', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function deleteDiaryEntry(date: string, entryId: string): Promise<boolean> {
    saving.value = true
    try {
      const updated = await getRepository().deleteDiaryEntry(date, entryId)
      if (date === currentDiaryDate.value) {
        currentDiaryDay.value = updated
      }
      toasts.info('Запись удалена из дневника')
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось удалить запись'
      toasts.error('Ошибка удаления', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function archiveDiaryDay(date: string, payload?: ArchiveDiaryDayRequest): Promise<boolean> {
    saving.value = true
    try {
      const archived = await getRepository().archiveDiaryDay(date, payload)
      if (date === currentDiaryDate.value) {
        currentDiaryDay.value = archived
      }
      await loadDiaryHistory()
      toasts.success('День сохранён в историю', `${date} · ${archived.totalCaloriesKcal} ккал`)
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось архивировать день'
      toasts.error('Ошибка архивации', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function reopenDiaryDay(date: string): Promise<boolean> {
    saving.value = true
    try {
      const reopened = await getRepository().reopenDiaryDay(date)
      if (date === currentDiaryDate.value) {
        currentDiaryDay.value = reopened
      }
      await loadDiaryHistory()
      toasts.info('День открыт для редактирования', date)
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось открыть день'
      toasts.error('Ошибка', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function deleteDiaryDay(date: string): Promise<boolean> {
    saving.value = true
    try {
      await getRepository().deleteDiaryDay(date)
      diaryHistory.value = diaryHistory.value.filter(d => d.date !== date)
      if (currentDiaryDate.value === date) {
        await loadDiaryDay(date)
      }
      toasts.info('День удалён из истории', date)
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось удалить день'
      toasts.error('Ошибка удаления', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function switchApiConfig(nextMode: ApiMode, nextBaseUrl: string) {
    apiMode.value = nextMode
    apiBase.value = nextBaseUrl.trim() || '/api/v1'
    if (import.meta.client) {
      const stored: StoredApiConfig = { mode: apiMode.value, apiBase: apiBase.value }
      localStorage.setItem(STORAGE_KEYS.API_CONFIG_OVERRIDE, JSON.stringify(stored))
    }
    initialized.value = false
    await loadAll(true)
  }

  function resetApiConfigOverride() {
    if (import.meta.client) {
      localStorage.removeItem(STORAGE_KEYS.API_CONFIG_OVERRIDE)
    }
    apiMode.value = defaultMode
    apiBase.value = defaultApiBase
  }

  async function checkBackendHealth(targetBaseUrl?: string): Promise<HealthResponseDto> {
    const repo = resolveFoodRepository({
      mode: 'http',
      apiBase: targetBaseUrl ?? apiBase.value,
    })
    return await repo.checkHealth()
  }

  async function exportData(): Promise<ExportBundleDto> {
    return await getRepository().exportAll()
  }

  async function importData(bundle: ExportBundleDto): Promise<boolean> {
    saving.value = true
    try {
      await getRepository().importAll(bundle)
      await loadAll(true)
      toasts.success('Данные импортированы', `Загружено позиций: ${bundle.items.length}`)
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось импортировать файл'
      toasts.error('Ошибка импорта', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  async function resetDemoData(): Promise<boolean> {
    const repo = getRepository()
    if (!repo.resetDemoData) return false
    saving.value = true
    try {
      await repo.resetDemoData()
      await loadAll(true)
      toasts.info('Демо-данные восстановлены')
      return true
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось сбросить данные'
      toasts.error('Ошибка', msg)
      return false
    }
    finally {
      saving.value = false
    }
  }

  // Управление глобальной модалкой продукта
  function openAddModal(prefill?: FridgeFormPrefill) {
    editingItem.value = null
    itemPrefill.value = prefill ?? null
    itemModalOpen.value = true
  }

  function openEditModal(item: FridgeItemDto) {
    editingItem.value = { ...item, nutrition: { ...item.nutrition } }
    itemPrefill.value = null
    itemModalOpen.value = true
  }

  function closeItemModal() {
    itemModalOpen.value = false
    editingItem.value = null
    itemPrefill.value = null
  }

  return {
    // состояние
    apiMode,
    apiBase,
    items,
    enrichedItems,
    templates,
    settings,
    summary,
    currentDiaryDate,
    currentDiaryDay,
    diaryHistory,
    loading,
    saving,
    error,
    initialized,
    // модалка
    itemModalOpen,
    editingItem,
    itemPrefill,
    openAddModal,
    openEditModal,
    closeItemModal,
    // действия
    loadAll,
    createItem,
    updateItem,
    consumeItem,
    deleteItem,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    updateSettings,
    loadDiaryDay,
    loadDiaryHistory,
    addDiaryEntry,
    deleteDiaryEntry,
    archiveDiaryDay,
    reopenDiaryDay,
    deleteDiaryDay,
    switchApiConfig,
    resetApiConfigOverride,
    checkBackendHealth,
    exportData,
    importData,
    resetDemoData,
  }
}
