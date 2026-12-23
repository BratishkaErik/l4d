package ya.neznau.l4d.template

import jakarta.validation.constraints.NotBlank
import ya.neznau.l4d.common.*
import java.math.BigDecimal
import java.time.Instant
import java.util.UUID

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

data class CreateFoodTemplateRequest(
    @field:NotBlank
    val name: String,
    val brand: String? = null,
    val category: FoodCategory = FoodCategory.OTHER,
    val defaultZone: StorageZone = StorageZone.MAIN,
    val defaultUnit: UnitType = UnitType.GRAM,
    val defaultQuantity: Double = 100.0,
    val defaultShelfLifeDays: Int = 7,
    val defaultPrice: BigDecimal = BigDecimal.ZERO,
    val currency: CurrencyCode? = null,
    val nutritionBasis: NutritionBasis = NutritionBasis.PER_100,
    val nutrition: NutritionDto = NutritionDto(),
    val notes: String? = null,
)

data class UpdateFoodTemplateRequest(
    val name: String? = null,
    val brand: String? = null,
    val category: FoodCategory? = null,
    val defaultZone: StorageZone? = null,
    val defaultUnit: UnitType? = null,
    val defaultQuantity: Double? = null,
    val defaultShelfLifeDays: Int? = null,
    val defaultPrice: BigDecimal? = null,
    val currency: CurrencyCode? = null,
    val nutritionBasis: NutritionBasis? = null,
    val nutrition: NutritionDto? = null,
    val notes: String? = null,
)

fun FoodTemplateEntity.toDto(): FoodTemplateDto = FoodTemplateDto(
    id = requireNotNull(id),
    name = name,
    brand = brand,
    category = category,
    defaultZone = defaultZone,
    defaultUnit = defaultUnit,
    defaultQuantity = defaultQuantity.toDouble(),
    defaultShelfLifeDays = defaultShelfLifeDays,
    defaultPrice = defaultPrice.toMoney(),
    currency = currency,
    nutritionBasis = nutritionBasis,
    nutrition = nutrition.toDto(),
    notes = notes,
    usageCount = usageCount,
    lastUsedAt = lastUsedAt,
    createdAt = createdAt,
    updatedAt = updatedAt,
)
