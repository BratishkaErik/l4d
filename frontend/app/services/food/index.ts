import type { ApiMode } from '~/types/domain'
import type { FoodRepository } from './foodRepository'
import { HttpFoodRepository } from './httpFoodRepository'
import { MockFoodRepository } from './mockFoodRepository'

let singletonMock: MockFoodRepository | null = null
let cachedHttpKey = ''
let cachedHttpRepo: HttpFoodRepository | null = null

export interface RepositoryFactoryConfig {
  mode: ApiMode
  apiBase: string
  getAccessToken?: () => string | null
}

/**
 * Возвращает реализацию репозитория для текущего режима ('mock' | 'http').
 */
export function resolveFoodRepository(config: RepositoryFactoryConfig): FoodRepository {
  if (config.mode === 'http') {
    const key = config.apiBase.trim()
    if (!cachedHttpRepo || cachedHttpKey !== key) {
      cachedHttpKey = key
      cachedHttpRepo = new HttpFoodRepository(key, config.getAccessToken)
    }
    return cachedHttpRepo
  }

  if (!singletonMock) {
    singletonMock = new MockFoodRepository()
  }
  return singletonMock
}

export type { FoodRepository } from './foodRepository'
