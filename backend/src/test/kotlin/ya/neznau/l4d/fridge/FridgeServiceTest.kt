package ya.neznau.l4d.fridge

import org.junit.jupiter.api.Test
import org.mockito.Mockito.*
import ya.neznau.l4d.common.*
import ya.neznau.l4d.settings.FridgeSettingsEntity
import ya.neznau.l4d.settings.SettingsService
import ya.neznau.l4d.template.TemplateService
import java.math.BigDecimal
import java.time.LocalDate
import java.util.Optional
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertNull

class FridgeServiceTest {

    @Test
    fun `computeExpiryStatus classifies red yellow and green properly`() {
        assertEquals(ExpiryStatus.EXPIRED, computeExpiryStatus(-1, 0, 3))
        assertEquals(ExpiryStatus.EXPIRED, computeExpiryStatus(0, 0, 3))
        assertEquals(ExpiryStatus.EXPIRING_SOON, computeExpiryStatus(1, 0, 3))
        assertEquals(ExpiryStatus.EXPIRING_SOON, computeExpiryStatus(3, 0, 3))
        assertEquals(ExpiryStatus.FRESH, computeExpiryStatus(4, 0, 3))
    }

    @Test
    fun `consume deletes item when remaining quantity is zero or less`() {
        val repo = mock(FridgeItemRepository::class.java)
        val settingsService = mock(SettingsService::class.java)
        val templateService = mock(TemplateService::class.java)
        val id = UUID.randomUUID()
        val item = FridgeItemEntity(
            id = id,
            name = "Yogurt",
            category = FoodCategory.DAIRY,
            zone = StorageZone.MAIN,
            quantity = BigDecimal("200.000"),
            initialQuantity = BigDecimal("200.000"),
            unit = UnitType.GRAM,
            purchasedAt = LocalDate.now(),
            expiresAt = LocalDate.now().plusDays(2),
        )

        `when`(settingsService.getEntity()).thenReturn(FridgeSettingsEntity(id = 1))
        `when`(repo.findById(id)).thenReturn(Optional.of(item))

        val service = FridgeService(repo, settingsService, templateService)
        val result = service.consume(id, 250.0)

        assertNull(result)
        verify(repo).delete(item)
    }

    @Test
    fun `summary calculates counts and at risk value`() {
        val repo = mock(FridgeItemRepository::class.java)
        val settingsService = mock(SettingsService::class.java)
        val templateService = mock(TemplateService::class.java)
        val today = LocalDate.now()

        val expired = FridgeItemEntity(
            id = UUID.randomUUID(),
            name = "Old Milk",
            category = FoodCategory.DAIRY,
            zone = StorageZone.DOOR,
            quantity = BigDecimal("1000.000"),
            initialQuantity = BigDecimal("1000.000"),
            unit = UnitType.MILLILITER,
            price = BigDecimal("500.00"),
            purchasedAt = today.minusDays(5),
            expiresAt = today.minusDays(1),
        )
        val fresh = FridgeItemEntity(
            id = UUID.randomUUID(),
            name = "Eggs",
            category = FoodCategory.DAIRY,
            zone = StorageZone.DOOR,
            quantity = BigDecimal("10.000"),
            initialQuantity = BigDecimal("10.000"),
            unit = UnitType.PIECE,
            price = BigDecimal("700.00"),
            purchasedAt = today,
            expiresAt = today.plusDays(10),
        )

        `when`(settingsService.getEntity()).thenReturn(FridgeSettingsEntity(id = 1))
        `when`(repo.findAll()).thenReturn(listOf(expired, fresh))

        val service = FridgeService(repo, settingsService, templateService)
        val summary = service.summary()

        assertEquals(2, summary.totalItems)
        assertEquals(1, summary.expiredCount)
        assertEquals(0, summary.expiringSoonCount)
        assertEquals(1, summary.freshCount)
        assertEquals(BigDecimal("1200.00"), summary.totalValue)
        assertEquals(BigDecimal("500.00"), summary.atRiskValue)
    }
}
