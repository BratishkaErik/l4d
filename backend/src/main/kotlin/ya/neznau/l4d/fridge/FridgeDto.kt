package ya.neznau.l4d.fridge

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Positive
import ya.neznau.l4d.common.*
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.util.UUID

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
    val daysLeft: Long,
    val status: ExpiryStatus,
)

data class CreateFridgeItemRequest(
    val templateId: UUID? = null,
    @field:NotBlank
    val name: String,
    val brand: String? = null,
    val category: FoodCategory = FoodCategory.OTHER,
    val zone: StorageZone = StorageZone.MAIN,
    @field:Positive
    val quantity: Double,
    val unit: UnitType = UnitType.GRAM,
    val price: BigDecimal = BigDecimal.ZERO,
    val currency: CurrencyCode? = null,
    val nutritionBasis: NutritionBasis = NutritionBasis.PER_100,
    val nutrition: NutritionDto = NutritionDto(),
    val purchasedAt: LocalDate = LocalDate.now(),
    val expiresAt: LocalDate = LocalDate.now().plusDays(7),
    val openedAt: LocalDate? = null,
    val notes: String? = null,
    val saveAsTemplate: Boolean = true,
    val defaultShelfLifeDays: Int? = null,
)

data class UpdateFridgeItemRequest(
    val name: String? = null,
    val brand: String? = null,
    val category: FoodCategory? = null,
    val zone: StorageZone? = null,
    val quantity: Double? = null,
    val unit: UnitType? = null,
    val price: BigDecimal? = null,
    val currency: CurrencyCode? = null,
    val nutritionBasis: NutritionBasis? = null,
    val nutrition: NutritionDto? = null,
    val purchasedAt: LocalDate? = null,
    val expiresAt: LocalDate? = null,
    val openedAt: LocalDate? = null,
    val notes: String? = null,
)

data class ConsumeFridgeItemRequest(
    @field:Positive
    val amount: Double,
    val reason: ConsumeReason = ConsumeReason.EATEN,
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

fun computeExpiryStatus(daysLeft: Long, dangerDays: Int, warningDays: Int): ExpiryStatus = when {
    daysLeft <= dangerDays -> ExpiryStatus.EXPIRED
    daysLeft <= warningDays -> ExpiryStatus.EXPIRING_SOON
    else -> ExpiryStatus.FRESH
}

fun FridgeItemEntity.toDto(
    today: LocalDate,
    dangerDays: Int,
    warningDays: Int,
): FridgeItemDto {
    val daysLeft = ChronoUnit.DAYS.between(today, expiresAt)
    val status = computeExpiryStatus(daysLeft, dangerDays, warningDays)
    return FridgeItemDto(
        id = requireNotNull(id),
        templateId = templateId,
        name = name,
        brand = brand,
        category = category,
        zone = zone,
        quantity = quantity.toDouble(),
        initialQuantity = initialQuantity.toDouble(),
        unit = unit,
        price = price.toMoney(),
        currency = currency,
        nutritionBasis = nutritionBasis,
        nutrition = nutrition.toDto(),
        purchasedAt = purchasedAt,
        expiresAt = expiresAt,
        openedAt = openedAt,
        notes = notes,
        createdAt = createdAt,
        updatedAt = updatedAt,
        daysLeft = daysLeft,
        status = status,
    )
}
