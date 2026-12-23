package ya.neznau.l4d.diary

import jakarta.persistence.*
import ya.neznau.l4d.common.*
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Entity
@Table(name = "diary_days")
class DiaryDayEntity(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @Column(nullable = false, unique = true)
    var date: LocalDate,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    var status: DiaryDayStatus = DiaryDayStatus.OPEN,

    @Column(name = "calorie_goal_snapshot", nullable = false)
    var calorieGoalSnapshot: Int = 2200,

    @Column(name = "protein_goal_g", nullable = false, precision = 10, scale = 2)
    var proteinGoalG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "fat_goal_g", nullable = false, precision = 10, scale = 2)
    var fatGoalG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "carbs_goal_g", nullable = false, precision = 10, scale = 2)
    var carbsGoalG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "total_calories_kcal", nullable = false, precision = 10, scale = 2)
    var totalCaloriesKcal: BigDecimal = BigDecimal.ZERO,

    @Column(name = "total_protein_g", nullable = false, precision = 10, scale = 2)
    var totalProteinG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "total_fat_g", nullable = false, precision = 10, scale = 2)
    var totalFatG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "total_carbs_g", nullable = false, precision = 10, scale = 2)
    var totalCarbsG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "total_cost", nullable = false, precision = 12, scale = 2)
    var totalCost: BigDecimal = BigDecimal.ZERO,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    var currency: CurrencyCode = CurrencyCode.KZT,

    @Column(columnDefinition = "TEXT")
    var notes: String? = null,

    @Column(name = "archived_at")
    var archivedAt: Instant? = null,

    @OneToMany(mappedBy = "day", cascade = [CascadeType.ALL], orphanRemoval = true, fetch = FetchType.EAGER)
    var entries: MutableList<DiaryEntryEntity> = mutableListOf(),

    @Column(name = "created_at", nullable = false)
    var createdAt: Instant = Instant.now(),

    @Column(name = "updated_at", nullable = false)
    var updatedAt: Instant = Instant.now(),
)

@Entity
@Table(name = "diary_entries")
class DiaryEntryEntity(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "day_id", nullable = false)
    var day: DiaryDayEntity,

    @Column(nullable = false)
    var date: LocalDate,

    @Enumerated(EnumType.STRING)
    @Column(name = "meal_type", nullable = false, length = 16)
    var mealType: MealType,

    @Column(name = "fridge_item_id")
    var fridgeItemId: UUID? = null,

    @Column(name = "template_id")
    var templateId: UUID? = null,

    @Column(nullable = false, length = 200)
    var name: String,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    var category: FoodCategory,

    @Column(nullable = false, precision = 12, scale = 3)
    var quantity: BigDecimal,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    var unit: UnitType,

    @Column(name = "calories_kcal", nullable = false, precision = 10, scale = 2)
    var caloriesKcal: BigDecimal = BigDecimal.ZERO,

    @Column(name = "protein_g", nullable = false, precision = 10, scale = 2)
    var proteinG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "fat_g", nullable = false, precision = 10, scale = 2)
    var fatG: BigDecimal = BigDecimal.ZERO,

    @Column(name = "carbs_g", nullable = false, precision = 10, scale = 2)
    var carbsG: BigDecimal = BigDecimal.ZERO,

    @Column(nullable = false, precision = 12, scale = 2)
    var cost: BigDecimal = BigDecimal.ZERO,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    var currency: CurrencyCode = CurrencyCode.KZT,

    @Column(columnDefinition = "TEXT")
    var notes: String? = null,

    @Column(name = "eaten_at", nullable = false)
    var eatenAt: Instant = Instant.now(),
)
