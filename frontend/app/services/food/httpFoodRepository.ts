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
  PageResponse,
  UpdateFoodTemplateRequest,
  UpdateFridgeItemRequest,
} from '~/types/api'
import type { FoodRepository } from './foodRepository'
import { createApiClient, type ApiClient } from '~/services/http/apiClient'

function unwrapList<T>(response: T[] | PageResponse<T>): T[] {
  if (Array.isArray(response)) return response
  if (response && Array.isArray(response.content)) return response.content
  return []
}

/**
 * REST-реализация для подключения к бэкенду на Kotlin + Spring Boot 4.
 *
 * Все пути соответствуют спецификации в frontend/API_CONTRACT.md.
 * При желании можно вернуть либо простой JSON-массив, либо Spring Data Page<T> —
 * unwrapList() корректно поддерживает оба формата.
 */
export class HttpFoodRepository implements FoodRepository {
  readonly mode = 'http' as const
  private readonly api: ApiClient

  constructor(baseUrl: string, getAccessToken?: () => string | null) {
    this.api = createApiClient({ baseUrl, getAccessToken })
  }

  async checkHealth(): Promise<HealthResponseDto> {
    return await this.api.get<HealthResponseDto>('/health')
  }

  async listItems(query?: FridgeItemsQuery): Promise<FridgeItemDto[]> {
    const res = await this.api.get<FridgeItemDto[] | PageResponse<FridgeItemDto>>('/fridge-items', {
      search: query?.search,
      status: query?.status && query.status !== 'ALL' ? query.status : undefined,
      category: query?.category && query.category !== 'ALL' ? query.category : undefined,
      zone: query?.zone && query.zone !== 'ALL' ? query.zone : undefined,
      sortBy: query?.sortBy,
      sortDir: query?.sortDir,
      page: query?.page,
      size: query?.size,
    })
    return unwrapList(res)
  }

  async getItem(id: string): Promise<FridgeItemDto> {
    return await this.api.get<FridgeItemDto>(`/fridge-items/${encodeURIComponent(id)}`)
  }

  async createItem(payload: CreateFridgeItemRequest): Promise<FridgeItemDto> {
    return await this.api.post<FridgeItemDto>('/fridge-items', payload)
  }

  async updateItem(id: string, payload: UpdateFridgeItemRequest): Promise<FridgeItemDto> {
    return await this.api.put<FridgeItemDto>(`/fridge-items/${encodeURIComponent(id)}`, payload)
  }

  async consumeItem(id: string, payload: ConsumeFridgeItemRequest): Promise<FridgeItemDto | null> {
    const res = await this.api.post<FridgeItemDto | null | ''>(
      `/fridge-items/${encodeURIComponent(id)}/consume`,
      payload,
    )
    if (!res) return null
    return res
  }

  async deleteItem(id: string): Promise<void> {
    await this.api.delete(`/fridge-items/${encodeURIComponent(id)}`)
  }

  async getSummary(): Promise<FridgeSummaryDto> {
    return await this.api.get<FridgeSummaryDto>('/fridge-items/summary')
  }

  async listTemplates(search?: string): Promise<FoodTemplateDto[]> {
    const res = await this.api.get<FoodTemplateDto[] | PageResponse<FoodTemplateDto>>(
      '/food-templates',
      { search: search?.trim() || undefined },
    )
    return unwrapList(res)
  }

  async createTemplate(payload: CreateFoodTemplateRequest): Promise<FoodTemplateDto> {
    return await this.api.post<FoodTemplateDto>('/food-templates', payload)
  }

  async updateTemplate(id: string, payload: UpdateFoodTemplateRequest): Promise<FoodTemplateDto> {
    return await this.api.put<FoodTemplateDto>(`/food-templates/${encodeURIComponent(id)}`, payload)
  }

  async deleteTemplate(id: string): Promise<void> {
    await this.api.delete(`/food-templates/${encodeURIComponent(id)}`)
  }

  async getSettings(): Promise<FridgeSettingsDto> {
    return await this.api.get<FridgeSettingsDto>('/settings')
  }

  async updateSettings(payload: FridgeSettingsDto): Promise<FridgeSettingsDto> {
    return await this.api.put<FridgeSettingsDto>('/settings', payload)
  }

  async getDiaryDay(date: string): Promise<DiaryDayDto> {
    return await this.api.get<DiaryDayDto>(`/diary/days/${encodeURIComponent(date)}`)
  }

  async listDiaryHistory(): Promise<DiaryDayDto[]> {
    const res = await this.api.get<DiaryDayDto[] | PageResponse<DiaryDayDto>>(
      '/diary/days',
      { status: 'ARCHIVED' },
    )
    return unwrapList(res)
  }

  async addDiaryEntry(date: string, payload: CreateDiaryEntryRequest): Promise<DiaryDayDto> {
    return await this.api.post<DiaryDayDto>(`/diary/days/${encodeURIComponent(date)}/entries`, payload)
  }

  async deleteDiaryEntry(date: string, entryId: string): Promise<DiaryDayDto> {
    return await this.api.delete<DiaryDayDto>(
      `/diary/days/${encodeURIComponent(date)}/entries/${encodeURIComponent(entryId)}`,
    )
  }

  async archiveDiaryDay(date: string, payload?: ArchiveDiaryDayRequest): Promise<DiaryDayDto> {
    return await this.api.post<DiaryDayDto>(
      `/diary/days/${encodeURIComponent(date)}/archive`,
      payload ?? {},
    )
  }

  async reopenDiaryDay(date: string): Promise<DiaryDayDto> {
    return await this.api.post<DiaryDayDto>(`/diary/days/${encodeURIComponent(date)}/reopen`, {})
  }

  async deleteDiaryDay(date: string): Promise<void> {
    await this.api.delete(`/diary/days/${encodeURIComponent(date)}`)
  }

  async exportAll(): Promise<ExportBundleDto> {
    const [settings, templates, items, diaryDays] = await Promise.all([
      this.getSettings(),
      this.listTemplates(),
      this.listItems(),
      this.listDiaryHistory(),
    ])
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      settings,
      templates,
      items,
      diaryDays,
    }
  }

  async importAll(bundle: ExportBundleDto): Promise<void> {
    await this.api.post('/fridge-items/import', bundle)
  }
}
