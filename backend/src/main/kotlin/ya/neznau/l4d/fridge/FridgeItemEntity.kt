package ya.neznau.l4d.fridge

import jakarta.persistence.*
import ya.neznau.l4d.common.*
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Entity
@Table(name = "fridge_items")
class FridgeItemEntity(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @Column(name = "template_id")
    var templateId: UUID? = null,

    @Column(nullable = false, length = 200)
    var name: String,

    @Column(length = 120)
    var brand: String? = null,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    var category: FoodCategory,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    var zone: StorageZone,

    @Column(nullable = false, precision = 12, scale = 3)
    var quantity: BigDecimal,

    @Column(name = "initial_quantity", nullable = false, precision = 12, scale = 3)
    var initialQuantity: BigDecimal,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    var unit: UnitType,

    @Column(nullable = false, precision = 12, scale = 2)
    var price: BigDecimal = BigDecimal.ZERO,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    var currency: CurrencyCode = CurrencyCode.KZT,

    @Enumerated(EnumType.STRING)
    @Column(name = "nutrition_basis", nullable = false, length = 16)
    var nutritionBasis: NutritionBasis = NutritionBasis.PER_100,

    @Embedded
    var nutrition: NutritionEmbeddable = NutritionEmbeddable(),

    @Column(name = "purchased_at", nullable = false)
    var purchasedAt: LocalDate,

    @Column(name = "expires_at", nullable = false)
    var expiresAt: LocalDate,

    @Column(name = "opened_at")
    var openedAt: LocalDate? = null,

    @Column(columnDefinition = "TEXT")
    var notes: String? = null,

    @Column(name = "created_at", nullable = false)
    var createdAt: Instant = Instant.now(),

    @Column(name = "updated_at", nullable = false)
    var updatedAt: Instant = Instant.now(),
)
