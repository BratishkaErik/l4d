package ya.neznau.l4d.diary

import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import ya.neznau.l4d.common.*
import ya.neznau.l4d.fridge.FridgeService
import ya.neznau.l4d.settings.SettingsService
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Service
class DiaryService(
    private val dayRepository: DiaryDayRepository,
    private val settingsService: SettingsService,
    private val fridgeService: FridgeService,
) {
    @Transactional
    fun getOrCreateEntity(date: LocalDate): DiaryDayEntity {
        dayRepository.findByDate(date)?.let { return it }
        val settings = settingsService.getEntity()
        val now = Instant.now()
        val kcalGoal = settings.dailyCalorieGoal.coerceAtLeast(1)
        val day = DiaryDayEntity(
            date = date,
            status = DiaryDayStatus.OPEN,
            calorieGoalSnapshot = kcalGoal,
            proteinGoalG = ((kcalGoal * 0.25) / 4.0).toScale2(),
            fatGoalG = ((kcalGoal * 0.30) / 9.0).toScale2(),
            carbsGoalG = ((kcalGoal * 0.45) / 4.0).toScale2(),
            currency = settings.currency,
            createdAt = now,
            updatedAt = now,
        )
        return dayRepository.save(day)
    }

    @Transactional
    fun getDay(date: LocalDate): DiaryDayDto = getOrCreateEntity(date).toDto()

    @Transactional(readOnly = true)
    fun listDays(status: DiaryDayStatus?): List<DiaryDayDto> {
        val list = if (status != null) {
            dayRepository.findByStatusOrderByDateDesc(status)
        } else {
            dayRepository.findAllByOrderByDateDesc()
        }
        return list.map { it.toDto() }
    }

    @Transactional
    fun addEntry(date: LocalDate, req: CreateDiaryEntryRequest): DiaryDayDto {
        val day = getOrCreateEntity(date)
        val settings = settingsService.getEntity()
        val now = Instant.now()

        if (req.deductFromFridge && req.fridgeItemId != null) {
            fridgeService.consume(req.fridgeItemId, req.quantity)
        }

        val entry = DiaryEntryEntity(
            day = day,
            date = date,
            mealType = req.mealType,
            fridgeItemId = req.fridgeItemId,
            templateId = req.templateId,
            name = req.name.trim(),
            category = req.category,
            quantity = req.quantity.toScale3(),
            unit = req.unit,
            caloriesKcal = req.caloriesKcal.toScale2(),
            proteinG = req.proteinG.toScale2(),
            fatG = req.fatG.toScale2(),
            carbsG = req.carbsG.toScale2(),
            cost = req.cost.toMoney(),
            currency = req.currency ?: settings.currency,
            notes = req.notes?.trim()?.ifEmpty { null },
            eatenAt = now,
        )
        day.entries.add(entry)
        recalculateTotals(day)
        day.updatedAt = now
        return dayRepository.save(day).toDto()
    }

    @Transactional
    fun deleteEntry(date: LocalDate, entryId: UUID): DiaryDayDto {
        val day = dayRepository.findByDate(date) ?: throw NotFoundException("Diary day not found: $date")
        val removed = day.entries.removeIf { it.id == entryId }
        if (!removed) {
            throw NotFoundException("Diary entry not found: $entryId")
        }
        recalculateTotals(day)
        day.updatedAt = Instant.now()
        return dayRepository.save(day).toDto()
    }

    @Transactional
    fun archiveDay(date: LocalDate, req: ArchiveDiaryDayRequest?): DiaryDayDto {
        val day = getOrCreateEntity(date)
        val now = Instant.now()
        day.status = DiaryDayStatus.ARCHIVED
        day.archivedAt = now
        req?.notes?.let { day.notes = it.trim().ifEmpty { null } }
        recalculateTotals(day)
        day.updatedAt = now
        return dayRepository.save(day).toDto()
    }

    @Transactional
    fun reopenDay(date: LocalDate): DiaryDayDto {
        val day = dayRepository.findByDate(date) ?: throw NotFoundException("Diary day not found: $date")
        day.status = DiaryDayStatus.OPEN
        day.archivedAt = null
        day.updatedAt = Instant.now()
        return dayRepository.save(day).toDto()
    }

    @Transactional
    fun deleteDay(date: LocalDate) {
        val day = dayRepository.findByDate(date) ?: throw NotFoundException("Diary day not found: $date")
        dayRepository.delete(day)
    }

    private fun recalculateTotals(day: DiaryDayEntity) {
        var kcal = BigDecimal.ZERO
        var protein = BigDecimal.ZERO
        var fat = BigDecimal.ZERO
        var carbs = BigDecimal.ZERO
        var cost = BigDecimal.ZERO

        for (e in day.entries) {
            kcal = kcal.add(e.caloriesKcal)
            protein = protein.add(e.proteinG)
            fat = fat.add(e.fatG)
            carbs = carbs.add(e.carbsG)
            cost = cost.add(e.cost)
        }
        day.totalCaloriesKcal = kcal.toMoney()
        day.totalProteinG = protein.toMoney()
        day.totalFatG = fat.toMoney()
        day.totalCarbsG = carbs.toMoney()
        day.totalCost = cost.toMoney()
    }
}
