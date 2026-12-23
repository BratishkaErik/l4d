package ya.neznau.l4d.common

import jakarta.persistence.Column
import jakarta.persistence.Embeddable
import java.math.BigDecimal
import java.math.RoundingMode

data class NutritionDto(
    val caloriesKcal: Double = 0.0,
    val proteinG: Double = 0.0,
    val fatG: Double = 0.0,
    val carbsG: Double = 0.0,
)

@Embeddable
data class NutritionEmbeddable(
    @Column(name = "calories_kcal", nullable = false, precision = 10, scale = 2)
    var caloriesKcal: BigDecimal = BigDecimal.ZERO,

    @Column(name = "protein_g", nullable = false, precision = 10, scale = 2)
    var proteinG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "fat_g", nullable = false, precision = 10, scale = 2)
    var fatG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "carbs_g", nullable = false, precision = 10, scale = 2)
    var carbsG: BigDecimal = BigDecimal.ZERO,
) {
    fun toDto(): NutritionDto = NutritionDto(
        caloriesKcal = caloriesKcal.toDouble(),
        proteinG = proteinG.toDouble(),
        fatG = fatG.toDouble(),
        carbsG = carbsG.toDouble(),
    )
}

fun NutritionDto.toEmbeddable(): NutritionEmbeddable = NutritionEmbeddable(
    caloriesKcal = caloriesKcal.toScale2(),
    proteinG = proteinG.toScale2(),
    fatG = fatG.toScale2(),
    carbsG = carbsG.toScale2(),
)

fun Double.toScale2(): BigDecimal = BigDecimal.valueOf(this).setScale(2, RoundingMode.HALF_UP)

fun Double.toScale3(): BigDecimal = BigDecimal.valueOf(this).setScale(3, RoundingMode.HALF_UP)

fun BigDecimal.toMoney(): BigDecimal = setScale(2, RoundingMode.HALF_UP)
