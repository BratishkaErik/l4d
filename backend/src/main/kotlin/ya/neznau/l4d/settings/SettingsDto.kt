package ya.neznau.l4d.settings

import ya.neznau.l4d.common.*

data class NutritionProfileDto(
    val gender: Gender = Gender.MALE,
    val ageYears: Int = 25,
    val heightCm: Int = 178,
    val weightKg: Double = 75.0,
    val activityLevel: ActivityLevel = ActivityLevel.MODERATE,
    val goal: FitnessGoal = FitnessGoal.MAINTAIN,
    val peopleCount: Int = 1,
)

data class FridgeSettingsDto(
    val dangerThresholdDays: Int = 0,
    val warningThresholdDays: Int = 3,
    val currency: CurrencyCode = CurrencyCode.KZT,
    val dailyCalorieGoal: Int = 2200,
    val nutritionProfile: NutritionProfileDto? = null,
)

fun FridgeSettingsEntity.toDto(): FridgeSettingsDto {
    val p = profile
    val profileDto = if (p.gender != null && p.ageYears != null && p.heightCm != null && p.weightKg != null && p.activityLevel != null && p.goal != null) {
        NutritionProfileDto(
            gender = p.gender!!,
            ageYears = p.ageYears!!,
            heightCm = p.heightCm!!,
            weightKg = p.weightKg!!.toDouble(),
            activityLevel = p.activityLevel!!,
            goal = p.goal!!,
            peopleCount = p.peopleCount,
        )
    } else {
        null
    }
    return FridgeSettingsDto(
        dangerThresholdDays = dangerThresholdDays,
        warningThresholdDays = warningThresholdDays,
        currency = currency,
        dailyCalorieGoal = dailyCalorieGoal,
        nutritionProfile = profileDto,
    )
}
