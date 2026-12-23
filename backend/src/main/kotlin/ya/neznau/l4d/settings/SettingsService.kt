package ya.neznau.l4d.settings

import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import ya.neznau.l4d.common.BadRequestException
import ya.neznau.l4d.common.toScale2

@Service
class SettingsService(
    private val repository: FridgeSettingsRepository,
) {
    @Transactional
    fun getEntity(): FridgeSettingsEntity =
        repository.findById(1).orElseGet { repository.save(FridgeSettingsEntity(id = 1)) }

    @Transactional
    fun getSettings(): FridgeSettingsDto = getEntity().toDto()

    @Transactional
    fun updateSettings(dto: FridgeSettingsDto): FridgeSettingsDto {
        if (dto.warningThresholdDays < dto.dangerThresholdDays) {
            throw BadRequestException("warningThresholdDays must be >= dangerThresholdDays")
        }
        val entity = getEntity()
        entity.dangerThresholdDays = dto.dangerThresholdDays
        entity.warningThresholdDays = dto.warningThresholdDays
        entity.currency = dto.currency
        entity.dailyCalorieGoal = dto.dailyCalorieGoal.coerceAtLeast(1)

        val p = dto.nutritionProfile
        if (p != null) {
            entity.profile = NutritionProfileEmbeddable(
                gender = p.gender,
                ageYears = p.ageYears,
                heightCm = p.heightCm,
                weightKg = p.weightKg.toScale2(),
                activityLevel = p.activityLevel,
                goal = p.goal,
                peopleCount = p.peopleCount.coerceAtLeast(1),
            )
        }
        return repository.save(entity).toDto()
    }
}
