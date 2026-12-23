package ya.neznau.l4d.diary

import org.junit.jupiter.api.Test
import org.mockito.ArgumentMatchers.any
import org.mockito.Mockito.*
import ya.neznau.l4d.common.*
import ya.neznau.l4d.fridge.FridgeService
import ya.neznau.l4d.settings.FridgeSettingsEntity
import ya.neznau.l4d.settings.SettingsService
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID
import kotlin.test.assertEquals

class DiaryServiceTest {

    @Test
    fun `addEntry recalculates day totals and deducts from fridge when requested`() {
        val dayRepo = mock(DiaryDayRepository::class.java)
        val settingsService = mock(SettingsService::class.java)
        val fridgeService = mock(FridgeService::class.java)
        val date = LocalDate.of(2026, 12, 24)
        val fridgeId = UUID.randomUUID()
        val day = DiaryDayEntity(id = UUID.randomUUID(), date = date)

        `when`(dayRepo.findByDate(date)).thenReturn(day)
        `when`(settingsService.getEntity()).thenReturn(FridgeSettingsEntity(id = 1))
        `when`(dayRepo.save(any(DiaryDayEntity::class.java))).thenAnswer { inv ->
            val saved = inv.getArgument<DiaryDayEntity>(0)
            saved.entries.forEach { if (it.id == null) it.id = UUID.randomUUID() }
            saved
        }

        val service = DiaryService(dayRepo, settingsService, fridgeService)
        val result = service.addEntry(
            date,
            CreateDiaryEntryRequest(
                mealType = MealType.BREAKFAST,
                fridgeItemId = fridgeId,
                deductFromFridge = true,
                name = "Oatmeal",
                category = FoodCategory.GRAINS,
                quantity = 100.0,
                unit = UnitType.GRAM,
                caloriesKcal = 350.0,
                proteinG = 12.0,
                fatG = 6.0,
                carbsG = 60.0,
                cost = BigDecimal("250.00"),
            ),
        )

        verify(fridgeService).consume(fridgeId, 100.0)
        assertEquals(350.0, result.totalCaloriesKcal)
        assertEquals(12.0, result.totalProteinG)
        assertEquals(BigDecimal("250.00"), result.totalCost)
        assertEquals(1, result.entries.size)
    }

    @Test
    fun `archiveDay and reopenDay toggle status`() {
        val dayRepo = mock(DiaryDayRepository::class.java)
        val settingsService = mock(SettingsService::class.java)
        val fridgeService = mock(FridgeService::class.java)
        val date = LocalDate.of(2026, 12, 24)
        val day = DiaryDayEntity(id = UUID.randomUUID(), date = date)

        `when`(dayRepo.findByDate(date)).thenReturn(day)
        `when`(dayRepo.save(any(DiaryDayEntity::class.java))).thenAnswer { it.getArgument<DiaryDayEntity>(0) }

        val service = DiaryService(dayRepo, settingsService, fridgeService)
        val archived = service.archiveDay(date, ArchiveDiaryDayRequest("Done for today"))
        assertEquals(DiaryDayStatus.ARCHIVED, archived.status)
        assertEquals("Done for today", archived.notes)

        val reopened = service.reopenDay(date)
        assertEquals(DiaryDayStatus.OPEN, reopened.status)
    }
}
