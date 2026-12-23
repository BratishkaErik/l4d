package ya.neznau.l4d.template

import jakarta.persistence.*
import ya.neznau.l4d.common.*
import java.math.BigDecimal
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "food_templates")
class FoodTemplateEntity(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @Column(nullable = false, length = 200)
    var name: String,

    @Column(length = 120)
    var brand: String? = null,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    var category: FoodCategory,

    @Enumerated(EnumType.STRING)
    @Column(name = "default_zone", nullable = false, length = 32)
    var defaultZone: StorageZone,

    @Enumerated(EnumType.STRING)
    @Column(name = "default_unit", nullable = false, length = 32)
    var defaultUnit: UnitType,

    @Column(name = "default_quantity", nullable = false, precision = 12, scale = 3)
    var defaultQuantity: BigDecimal,

    @Column(name = "default_shelf_life_days", nullable = false)
    var defaultShelfLifeDays: Int = 7,

    @Column(name = "default_price", nullable = false, precision = 12, scale = 2)
    var defaultPrice: BigDecimal = BigDecimal.ZERO,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    var currency: CurrencyCode = CurrencyCode.KZT,

    @Enumerated(EnumType.STRING)
    @Column(name = "nutrition_basis", nullable = false, length = 16)
    var nutritionBasis: NutritionBasis = NutritionBasis.PER_100,

    @Embedded
    var nutrition: NutritionEmbeddable = NutritionEmbeddable(),

    @Column(columnDefinition = "TEXT")
    var notes: String? = null,

    @Column(name = "usage_count", nullable = false)
    var usageCount: Int = 0,

    @Column(name = "last_used_at")
    var lastUsedAt: Instant? = null,

    @Column(name = "created_at", nullable = false)
    var createdAt: Instant = Instant.now(),

    @Column(name = "updated_at", nullable = false)
    var updatedAt: Instant = Instant.now(),
)
