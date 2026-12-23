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
  FridgeItemsQuery,
  FridgeSettingsDto,
  FridgeSummaryDto,
  HealthResponseDto,
  UpdateFoodTemplateRequest,
  UpdateFridgeItemRequest,
} from '~/types/api'

/**
 * Единый интерфейс доступа к данным (Repository Pattern).
 *
 * UI работает только через этот контракт и не знает, откуда приходят данные:
 * - MockFoodRepository (localStorage, демо-режим до подключения бэкенда)
 * - HttpFoodRepository (REST API на Kotlin + Spring Boot)
 */
export interface FoodRepository {
  readonly mode: 'mock' | 'http'

  // Здоровье бэкенда
  checkHealth(): Promise<HealthResponseDto>

  // Позиции в холодильнике
  listItems(query?: FridgeItemsQuery): Promise<FridgeItemDto[]>
  getItem(id: string): Promise<FridgeItemDto>
  createItem(payload: CreateFridgeItemRequest): Promise<FridgeItemDto>
  updateItem(id: string, payload: UpdateFridgeItemRequest): Promise<FridgeItemDto>
  consumeItem(id: string, payload: ConsumeFridgeItemRequest): Promise<FridgeItemDto | null>
  deleteItem(id: string): Promise<void>
  getSummary(): Promise<FridgeSummaryDto>

  // Каталог сохранённых продуктов (запомненные КБЖУ и цены)
  listTemplates(search?: string): Promise<FoodTemplateDto[]>
  createTemplate(payload: CreateFoodTemplateRequest): Promise<FoodTemplateDto>
  updateTemplate(id: string, payload: UpdateFoodTemplateRequest): Promise<FoodTemplateDto>
  deleteTemplate(id: string): Promise<void>

  // Настройки
  getSettings(): Promise<FridgeSettingsDto>
  updateSettings(payload: FridgeSettingsDto): Promise<FridgeSettingsDto>

  // Дневник калорий и архив дней
  getDiaryDay(date: string): Promise<DiaryDayDto>
  listDiaryHistory(): Promise<DiaryDayDto[]>
  addDiaryEntry(date: string, payload: CreateDiaryEntryRequest): Promise<DiaryDayDto>
  deleteDiaryEntry(date: string, entryId: string): Promise<DiaryDayDto>
  archiveDiaryDay(date: string, payload?: ArchiveDiaryDayRequest): Promise<DiaryDayDto>
  reopenDiaryDay(date: string): Promise<DiaryDayDto>
  deleteDiaryDay(date: string): Promise<void>

  // Экспорт / импорт / сброс (опционально для локальной работы и миграции данных на бэкенд)
  exportAll(): Promise<ExportBundleDto>
  importAll(bundle: ExportBundleDto): Promise<void>
  resetDemoData?(): Promise<void>
}
