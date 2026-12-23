package ya.neznau.l4d.settings

import jakarta.persistence.*
import ya.neznau.l4d.common.*
import java.math.BigDecimal

@Embeddable
data class NutritionProfileEmbeddable(
    @Enumerated(EnumType.STRING)
    @Column(name = "gender", length = 16)
    var gender: Gender? = null,

    @Column(name = "age_years")
    var ageYears: Int? = null,

    @Column(name = "height_cm")
    var heightCm: Int? = null,

    @Column(name = "weight_kg", precision = 6, scale = 2)
    var weightKg: BigDecimal? = null,

    @Enumerated(EnumType.STRING)
    @Column(name = "activity_level", length = 24)
    var activityLevel: ActivityLevel? = null,

    @Enumerated(EnumType.STRING)
    @Column(name = "goal", length = 16)
    var goal: FitnessGoal? = null,

    @Column(name = "people_count", nullable = false)
    var peopleCount: Int = 1,
)

@Entity
@Table(name = "fridge_settings")
class FridgeSettingsEntity(
    @Id
    var id: Int = 1,

    @Column(name = "danger_threshold_days", nullable = false)
    var dangerThresholdDays: Int = 0,

    @Column(name = "warning_threshold_days", nullable = false)
    var warningThresholdDays: Int = 3,

    @Enumerated(EnumType.STRING)
    @Column(name = "currency", nullable = false, length = 8)
    var currency: CurrencyCode = CurrencyCode.KZT,

    @Column(name = "daily_calorie_goal", nullable = false)
    var dailyCalorieGoal: Int = 2200,

    @Embedded
    var profile: NutritionProfileEmbeddable = NutritionProfileEmbeddable(),
)
