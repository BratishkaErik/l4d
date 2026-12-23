package ya.neznau.l4d.diary

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Positive
import ya.neznau.l4d.common.*
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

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
    val deductFromFridge: Boolean = false,
    @field:NotBlank
    val name: String,
    val category: FoodCategory = FoodCategory.OTHER,
    @field:Positive
    val quantity: Double,
    val unit: UnitType = UnitType.GRAM,
    val caloriesKcal: Double = 0.0,
    val proteinG: Double = 0.0,
    val fatG: Double = 0.0,
    val carbsG: Double = 0.0,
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

fun DiaryEntryEntity.toDto(): DiaryEntryDto = DiaryEntryDto(
    id = requireNotNull(id),
    date = date,
    mealType = mealType,
    fridgeItemId = fridgeItemId,
    templateId = templateId,
    name = name,
    category = category,
    quantity = quantity.toDouble(),
    unit = unit,
    caloriesKcal = caloriesKcal.toDouble(),
    proteinG = proteinG.toDouble(),
    fatG = fatG.toDouble(),
    carbsG = carbsG.toDouble(),
    cost = cost.toMoney(),
    currency = currency,
    notes = notes,
    eatenAt = eatenAt,
)

fun DiaryDayEntity.toDto(): DiaryDayDto = DiaryDayDto(
    id = requireNotNull(id),
    date = date,
    status = status,
    calorieGoalSnapshot = calorieGoalSnapshot,
    proteinGoalG = proteinGoalG.toDouble(),
    fatGoalG = fatGoalG.toDouble(),
    carbsGoalG = carbsGoalG.toDouble(),
    totalCaloriesKcal = totalCaloriesKcal.toDouble(),
    totalProteinG = totalProteinG.toDouble(),
    totalFatG = totalFatG.toDouble(),
    totalCarbsG = totalCarbsG.toDouble(),
    totalCost = totalCost.toMoney(),
    currency = currency,
    notes = notes,
    archivedAt = archivedAt,
    entries = entries.sortedBy { it.eatenAt }.map { it.toDto() },
    createdAt = createdAt,
    updatedAt = updatedAt,
)
