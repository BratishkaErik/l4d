# API-контракт для бэкенда (Kotlin / Spring Boot 4 + PostgreSQL)

Этот документ описывает REST API, с которым работает фронтенд (`app/services/food/httpFoodRepository.ts`).
Все типы строго соответствуют `app/types/api.ts` и спроектированы так, чтобы их было удобно реализовать на **Kotlin + Spring Boot 4 + Spring Data JPA + Jackson Kotlin + PostgreSQL**.

> **Маршрутизация в проде:** Caddy (`devops/ansible/roles/frontend/templates/Caddyfile.j2`) уже проксирует все запросы `/api/*` на Spring Boot (порт `8080`). Поэтому базовый путь по умолчанию — **`/api/v1`**.

---

## 1. Общие соглашения

- **Формат:** `application/json`, UTF-8, `camelCase`
- **ID:** UUID (строка), `@GeneratedValue(strategy = GenerationType.UUID)`
- **Календарные даты (`purchasedAt`, `expiresAt`, `openedAt`):** `java.time.LocalDate` → `"YYYY-MM-DD"`
- **Метки времени (`createdAt`, `updatedAt`, `lastUsedAt`):** `java.time.Instant` → ISO-8601 UTC (`"2026-12-23T18:00:00Z"`)
- **Деньги (`price`, `defaultPrice`, `totalValue`, `atRiskValue`):** `java.math.BigDecimal` (в JSON как число, например `119.50`)
- **Enum:** `UPPER_SNAKE_CASE` (стандартная сериализация Kotlin `enum class`)
- **Ошибки:** Spring Boot RFC 7807 `ProblemDetail` (`title`, `status`, `detail`, опционально `errors: Map<String, String>`). Фронтенд уже умеет парсить этот формат в `app/services/http/apiClient.ts`.
- **Списки:** эндпоинты `GET /fridge-items` и `GET /food-templates` поддерживают **оба варианта ответа** — либо простой массив `[...]`, либо Spring Data `Page<T>` (`{ content: [...], page, size, totalElements, totalPages }`).

---

## 2. Enums и DTO на Kotlin

```kotlin
package ya.neznau.l4d.api.dto

import jakarta.persistence.Embeddable
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

enum class FoodCategory {
    DAIRY, MEAT, VEGETABLES, FRUITS, DRINKS, BAKERY,
    GRAINS, SAUCES, READY_MEAL, FROZEN, SWEETS, OTHER
}

enum class StorageZone { MAIN, DOOR, CRISPER, FREEZER }

enum class UnitType { GRAM, KILOGRAM, MILLILITER, LITER, PIECE }

enum class ExpiryStatus { EXPIRED, EXPIRING_SOON, FRESH }

enum class CurrencyCode { RUB, KZT, USD, EUR }

enum class NutritionBasis { PER_100, PER_UNIT }

enum class ConsumeReason { EATEN, WASTED }

enum class Gender { MALE, FEMALE }

enum class ActivityLevel { SEDENTARY, LIGHT, MODERATE, ACTIVE, VERY_ACTIVE }

enum class FitnessGoal { LOSE, MAINTAIN, GAIN }

@Embeddable
data class NutritionProfileDto(
    val gender: Gender = Gender.MALE,
    val ageYears: Int = 25,
    val heightCm: Int = 178,
    val weightKg: Double = 75.0,
    val activityLevel: ActivityLevel = ActivityLevel.MODERATE,
    val goal: FitnessGoal = FitnessGoal.MAINTAIN,
    val peopleCount: Int = 1,
)

@Embeddable
data class NutritionDto(
    val caloriesKcal: Double = 0.0,
    val proteinG: Double = 0.0,
    val fatG: Double = 0.0,
    val carbsG: Double = 0.0,
)

data class FoodTemplateDto(
    val id: UUID,
    val name: String,
    val brand: String? = null,
    val category: FoodCategory,
    val defaultZone: StorageZone,
    val defaultUnit: UnitType,
    val defaultQuantity: Double,
    val defaultShelfLifeDays: Int,
    val defaultPrice: BigDecimal,
    val currency: CurrencyCode,
    val nutritionBasis: NutritionBasis,
    val nutrition: NutritionDto,
    val notes: String? = null,
    val usageCount: Int = 0,
    val lastUsedAt: Instant? = null,
    val createdAt: Instant,
    val updatedAt: Instant,
)

data class FridgeItemDto(
    val id: UUID,
    val templateId: UUID? = null,
    val name: String,
    val brand: String? = null,
    val category: FoodCategory,
    val zone: StorageZone,
    val quantity: Double,
    val initialQuantity: Double,
    val unit: UnitType,
    val price: BigDecimal,
    val currency: CurrencyCode,
    val nutritionBasis: NutritionBasis,
    val nutrition: NutritionDto,
    val purchasedAt: LocalDate,
    val expiresAt: LocalDate,
    val openedAt: LocalDate? = null,
    val notes: String? = null,
    val createdAt: Instant,
    val updatedAt: Instant,
    // Опционально: если не передавать, фронтенд пересчитает сам по expiresAt и порогам настроек
    val daysLeft: Long? = null,
    val status: ExpiryStatus? = null,
)

data class CreateFridgeItemRequest(
    val templateId: UUID? = null,
    val name: String,
    val brand: String? = null,
    val category: FoodCategory,
    val zone: StorageZone,
    val quantity: Double,
    val unit: UnitType,
    val price: BigDecimal,
    val currency: CurrencyCode? = null,
    val nutritionBasis: NutritionBasis,
    val nutrition: NutritionDto,
    val purchasedAt: LocalDate,
    val expiresAt: LocalDate,
    val openedAt: LocalDate? = null,
    val notes: String? = null,
    // Если true — автоматически создать или обновить запись в food_templates (запомнить КБЖУ и цену)
    val saveAsTemplate: Boolean = true,
    val defaultShelfLifeDays: Int? = null,
)

data class ConsumeFridgeItemRequest(
    val amount: Double,
    val reason: ConsumeReason,
)

data class FridgeSettingsDto(
    val dangerThresholdDays: Int = 0,
    val warningThresholdDays: Int = 3,
    val currency: CurrencyCode = CurrencyCode.KZT,
    val dailyCalorieGoal: Int = 2200,
    val nutritionProfile: NutritionProfileDto? = null,
)

enum class MealType { BREAKFAST, LUNCH, DINNER, SNACK }

enum class DiaryDayStatus { OPEN, ARCHIVED }

data class DiaryEntryDto(
    val id: UUID,
    val date: LocalDate,
    val mealType: MealType,
    val fridgeItemId: UUID? = null,
    val templateId: UUID? = null,
    val name: String,
    val category: FoodCategory,
    val quantity: Double,
    val unit: UnitType,
    val caloriesKcal: Double,
    val proteinG: Double,
    val fatG: Double,
    val carbsG: Double,
    val cost: BigDecimal,
    val currency: CurrencyCode = CurrencyCode.KZT,
    val notes: String? = null,
    val eatenAt: Instant,
)

data class CreateDiaryEntryRequest(
    val mealType: MealType,
    val fridgeItemId: UUID? = null,
    val templateId: UUID? = null,
    // Если true и указан fridgeItemId — автоматически списать порцию из fridge_items
    val deductFromFridge: Boolean = false,
    val name: String,
    val category: FoodCategory,
    val quantity: Double,
    val unit: UnitType,
    val caloriesKcal: Double,
    val proteinG: Double,
    val fatG: Double,
    val carbsG: Double,
    val cost: BigDecimal = BigDecimal.ZERO,
    val currency: CurrencyCode? = null,
    val notes: String? = null,
)

data class DiaryDayDto(
    val id: UUID,
    val date: LocalDate,
    val status: DiaryDayStatus,
    val calorieGoalSnapshot: Int,
    val proteinGoalG: Double,
    val fatGoalG: Double,
    val carbsGoalG: Double,
    val totalCaloriesKcal: Double,
    val totalProteinG: Double,
    val totalFatG: Double,
    val totalCarbsG: Double,
    val totalCost: BigDecimal,
    val currency: CurrencyCode = CurrencyCode.KZT,
    val notes: String? = null,
    val archivedAt: Instant? = null,
    val entries: List<DiaryEntryDto>,
    val createdAt: Instant,
    val updatedAt: Instant,
)

data class ArchiveDiaryDayRequest(
    val notes: String? = null,
)

data class FridgeSummaryDto(
    val totalItems: Int,
    val expiredCount: Int,
    val expiringSoonCount: Int,
    val freshCount: Int,
    val totalValue: BigDecimal,
    val atRiskValue: BigDecimal,
    val totalCaloriesKcal: Double,
    val totalProteinG: Double,
    val totalFatG: Double,
    val totalCarbsG: Double,
    val currency: CurrencyCode,
)

data class HealthResponseDto(
    val status: String = "UP",
    val service: String = "l4d-backend",
    val timestamp: Instant = Instant.now(),
)
```

---

## 3. Список REST-эндпоинтов

| Метод | Путь | Описание | Ответ |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Проверка доступности бэкенда | `HealthResponseDto` |
| `GET` | `/api/v1/fridge-items` | Список продуктов. Query: `search`, `status`, `category`, `zone`, `sortBy`, `sortDir`, `page`, `size` | `List<FridgeItemDto>` или `Page<FridgeItemDto>` |
| `GET` | `/api/v1/fridge-items/{id}` | Один продукт по UUID | `FridgeItemDto` |
| `POST` | `/api/v1/fridge-items` | Добавить продукт. При `saveAsTemplate=true` обновить/создать шаблон в `food_templates` | `201 Created` + `FridgeItemDto` |
| `PUT` | `/api/v1/fridge-items/{id}` | Обновить продукт (частичное обновление поддерживается) | `FridgeItemDto` |
| `POST` | `/api/v1/fridge-items/{id}/consume` | Списать часть количества (`EATEN`/`WASTED`). Если остаток ≤ 0 — удалить позицию и вернуть `204 No Content` | `FridgeItemDto` или `204` |
| `DELETE` | `/api/v1/fridge-items/{id}` | Удалить продукт | `204 No Content` |
| `GET` | `/api/v1/fridge-items/summary` | Сводка (количество по цветам, стоимость, КБЖУ) | `FridgeSummaryDto` |
| `POST` | `/api/v1/fridge-items/import` | Массовый импорт JSON-бэкапа (`ExportBundleDto`) | `204 No Content` |
| `GET` | `/api/v1/food-templates` | Каталог запомненных продуктов. Query: `search` | `List<FoodTemplateDto>` или `Page<FoodTemplateDto>` |
| `POST` | `/api/v1/food-templates` | Создать шаблон вручную | `201 Created` + `FoodTemplateDto` |
| `PUT` | `/api/v1/food-templates/{id}` | Обновить шаблон (КБЖУ, цена, срок) | `FoodTemplateDto` |
| `DELETE` | `/api/v1/food-templates/{id}` | Удалить шаблон (существующие `fridge_items` остаются, `template_id` → `NULL`) | `204 No Content` |
| `GET` | `/api/v1/settings` | Получить настройки светофора, валюты и цели калорий | `FridgeSettingsDto` |
| `PUT` | `/api/v1/settings` | Обновить настройки | `FridgeSettingsDto` |
| `GET` | `/api/v1/diary/days/{date}` | Получить дневник за дату (`YYYY-MM-DD`); если дня нет — создать `OPEN` с текущей нормой КБЖУ | `DiaryDayDto` |
| `GET` | `/api/v1/diary/days?status=ARCHIVED` | Список архивных (сохранённых) дней истории, по убыванию даты | `List<DiaryDayDto>` или `Page<DiaryDayDto>` |
| `POST` | `/api/v1/diary/days/{date}/entries` | Добавить приём пищи; при `deductFromFridge=true` списать количество из `fridge_items` | `DiaryDayDto` |
| `DELETE` | `/api/v1/diary/days/{date}/entries/{entryId}` | Удалить приём пищи и пересчитать итоги дня | `DiaryDayDto` |
| `POST` | `/api/v1/diary/days/{date}/archive` | Зафиксировать итоги и перевести день в статус `ARCHIVED` (тело: `ArchiveDiaryDayRequest`) | `DiaryDayDto` |
| `POST` | `/api/v1/diary/days/{date}/reopen` | Разархивировать день обратно в `OPEN` | `DiaryDayDto` |
| `DELETE` | `/api/v1/diary/days/{date}` | Удалить день вместе с записями | `204 No Content` |

> **Подсказка по `POST /fridge-items/import`:** формат тела соответствует кнопке «Экспорт JSON» на странице `/settings`:
> `{ schemaVersion: 1, exportedAt, settings, templates, items }`.

---

## 4. Рекомендуемая схема PostgreSQL

```sql
CREATE TABLE food_templates (
    id                      UUID PRIMARY KEY,
    name                    VARCHAR(200) NOT NULL,
    brand                   VARCHAR(120),
    category                VARCHAR(32)  NOT NULL,
    default_zone            VARCHAR(32)  NOT NULL,
    default_unit            VARCHAR(32)  NOT NULL,
    default_quantity        NUMERIC(12, 3) NOT NULL,
    default_shelf_life_days INT          NOT NULL DEFAULT 7,
    default_price           NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency                VARCHAR(8)   NOT NULL DEFAULT 'KZT',
    nutrition_basis         VARCHAR(16)  NOT NULL DEFAULT 'PER_100',
    calories_kcal           NUMERIC(10, 2) NOT NULL DEFAULT 0,
    protein_g               NUMERIC(10, 2) NOT NULL DEFAULT 0,
    fat_g                   NUMERIC(10, 2) NOT NULL DEFAULT 0,
    carbs_g                 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    notes                   TEXT,
    usage_count             INT          NOT NULL DEFAULT 0,
    last_used_at            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ  NOT NULL,
    updated_at              TIMESTAMPTZ  NOT NULL
);

CREATE TABLE fridge_items (
    id               UUID PRIMARY KEY,
    template_id      UUID REFERENCES food_templates(id) ON DELETE SET NULL,
    name             VARCHAR(200)   NOT NULL,
    brand            VARCHAR(120),
    category         VARCHAR(32)    NOT NULL,
    zone             VARCHAR(32)    NOT NULL,
    quantity         NUMERIC(12, 3) NOT NULL,
    initial_quantity NUMERIC(12, 3) NOT NULL,
    unit             VARCHAR(32)    NOT NULL,
    price            NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency         VARCHAR(8)     NOT NULL DEFAULT 'KZT',
    nutrition_basis  VARCHAR(16)    NOT NULL DEFAULT 'PER_100',
    calories_kcal    NUMERIC(10, 2) NOT NULL DEFAULT 0,
    protein_g        NUMERIC(10, 2) NOT NULL DEFAULT 0,
    fat_g            NUMERIC(10, 2) NOT NULL DEFAULT 0,
    carbs_g          NUMERIC(10, 2) NOT NULL DEFAULT 0,
    purchased_at     DATE           NOT NULL,
    expires_at       DATE           NOT NULL,
    opened_at        DATE,
    notes            TEXT,
    created_at       TIMESTAMPTZ    NOT NULL,
    updated_at       TIMESTAMPTZ    NOT NULL
);

CREATE INDEX idx_fridge_items_expires_at ON fridge_items(expires_at);
CREATE INDEX idx_food_templates_name ON food_templates(LOWER(name));

CREATE TABLE fridge_settings (
    id                     INT PRIMARY KEY CHECK (id = 1),
    danger_threshold_days  INT           NOT NULL DEFAULT 0,
    warning_threshold_days INT           NOT NULL DEFAULT 3,
    currency               VARCHAR(8)    NOT NULL DEFAULT 'KZT',
    daily_calorie_goal     INT           NOT NULL DEFAULT 2200,
    gender                 VARCHAR(16),
    age_years              INT,
    height_cm              INT,
    weight_kg              NUMERIC(6, 2),
    activity_level         VARCHAR(24),
    goal                   VARCHAR(16),
    people_count           INT           NOT NULL DEFAULT 1
);

CREATE TABLE diary_days (
    id                    UUID PRIMARY KEY,
    date                  DATE           NOT NULL UNIQUE,
    status                VARCHAR(16)    NOT NULL DEFAULT 'OPEN',
    calorie_goal_snapshot INT            NOT NULL,
    protein_goal_g        NUMERIC(10, 2) NOT NULL DEFAULT 0,
    fat_goal_g            NUMERIC(10, 2) NOT NULL DEFAULT 0,
    carbs_goal_g          NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_calories_kcal   NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_protein_g       NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_fat_g           NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_carbs_g         NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_cost            NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency              VARCHAR(8)     NOT NULL DEFAULT 'KZT',
    notes                 TEXT,
    archived_at           TIMESTAMPTZ,
    created_at            TIMESTAMPTZ    NOT NULL,
    updated_at            TIMESTAMPTZ    NOT NULL
);

CREATE TABLE diary_entries (
    id             UUID PRIMARY KEY,
    day_id         UUID           NOT NULL REFERENCES diary_days(id) ON DELETE CASCADE,
    date           DATE           NOT NULL,
    meal_type      VARCHAR(16)    NOT NULL,
    fridge_item_id UUID REFERENCES fridge_items(id) ON DELETE SET NULL,
    template_id    UUID REFERENCES food_templates(id) ON DELETE SET NULL,
    name           VARCHAR(200)   NOT NULL,
    category       VARCHAR(32)    NOT NULL,
    quantity       NUMERIC(12, 3) NOT NULL,
    unit           VARCHAR(32)    NOT NULL,
    calories_kcal  NUMERIC(10, 2) NOT NULL DEFAULT 0,
    protein_g      NUMERIC(10, 2) NOT NULL DEFAULT 0,
    fat_g          NUMERIC(10, 2) NOT NULL DEFAULT 0,
    carbs_g        NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cost           NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency       VARCHAR(8)     NOT NULL DEFAULT 'KZT',
    notes          TEXT,
    eaten_at       TIMESTAMPTZ    NOT NULL
);

CREATE INDEX idx_diary_days_status_date ON diary_days(status, date DESC);
CREATE INDEX idx_diary_entries_day_id ON diary_entries(day_id);
```

---

## 5. Логика светофора (красный / жёлтый / зелёный)

```kotlin
val daysLeft = ChronoUnit.DAYS.between(LocalDate.now(), item.expiresAt)
val status = when {
    daysLeft <= settings.dangerThresholdDays -> ExpiryStatus.EXPIRED        // Красный (по умолчанию <= 0)
    daysLeft <= settings.warningThresholdDays -> ExpiryStatus.EXPIRING_SOON // Жёлтый (по умолчанию 1..3)
    else -> ExpiryStatus.FRESH                                              // Зелёный (по умолчанию > 3)
}
```

---

## 6. Как подключить фронтенд к готовому бэкенду

1. **Без пересборки (прямо в UI):** открыть страницу `/settings`, выбрать **«Kotlin Spring Boot API»**, указать `http://localhost:8080/api/v1` (или `/api/v1` за Caddy), нажать **«Проверить /health»** → **«Применить режим»**.
2. **Через переменные окружения (Docker / prod):**
   ```env
   NUXT_PUBLIC_API_MODE=http
   NUXT_PUBLIC_API_BASE=/api/v1
   ```
3. **Для локальной разработки на разных портах (`3000` и `8080`):** добавить CORS в Spring Boot для `http://localhost:3000`.
4. **Задел под авторизацию (Spring Security / JWT):** в `app/composables/useFridge.ts` внутри `getRepository()` есть коллбэк `getAccessToken` — достаточно передать туда токен, и `apiClient.ts` автоматически добавит заголовок `Authorization: Bearer <token>`.
