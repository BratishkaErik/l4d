package ya.neznau.l4d.common

import org.springframework.http.HttpStatus
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.*
import ya.neznau.l4d.diary.DiaryDayDto
import ya.neznau.l4d.diary.DiaryDayEntity
import ya.neznau.l4d.diary.DiaryDayRepository
import ya.neznau.l4d.diary.DiaryEntryEntity
import ya.neznau.l4d.fridge.FridgeItemDto
import ya.neznau.l4d.fridge.FridgeItemEntity
import ya.neznau.l4d.fridge.FridgeItemRepository
import ya.neznau.l4d.settings.FridgeSettingsDto
import ya.neznau.l4d.settings.SettingsService
import ya.neznau.l4d.template.FoodTemplateDto
import ya.neznau.l4d.template.FoodTemplateEntity
import ya.neznau.l4d.template.FoodTemplateRepository
import java.time.Instant

data class ExportBundleDto(
    val schemaVersion: Int = 1,
    val exportedAt: Instant? = null,
    val settings: FridgeSettingsDto? = null,
    val templates: List<FoodTemplateDto> = emptyList(),
    val items: List<FridgeItemDto> = emptyList(),
    val diaryDays: List<DiaryDayDto> = emptyList(),
)

@RestController
@RequestMapping("/api/v1/fridge-items")
class ImportController(
    private val settingsService: SettingsService,
    private val templateRepository: FoodTemplateRepository,
    private val fridgeItemRepository: FridgeItemRepository,
    private val diaryDayRepository: DiaryDayRepository,
) {
    @PostMapping("/import")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    fun importBundle(@RequestBody bundle: ExportBundleDto) {
        bundle.settings?.let { settingsService.updateSettings(it) }

        diaryDayRepository.deleteAll()
        fridgeItemRepository.deleteAll()
        templateRepository.deleteAll()

        val savedTemplates = bundle.templates.map { t ->
            templateRepository.save(
                FoodTemplateEntity(
                    name = t.name,
                    brand = t.brand,
                    category = t.category,
                    defaultZone = t.defaultZone,
                    defaultUnit = t.defaultUnit,
                    defaultQuantity = t.defaultQuantity.toScale3(),
                    defaultShelfLifeDays = t.defaultShelfLifeDays,
                    defaultPrice = t.defaultPrice.toMoney(),
                    currency = t.currency,
                    nutritionBasis = t.nutritionBasis,
                    nutrition = t.nutrition.toEmbeddable(),
                    notes = t.notes,
                    usageCount = t.usageCount,
                    lastUsedAt = t.lastUsedAt,
                    createdAt = t.createdAt,
                    updatedAt = t.updatedAt,
                )
            )
        }
        val templateIdMap = bundle.templates.zip(savedTemplates).associate { (dto, entity) -> dto.id to entity.id }

        val savedItems = bundle.items.map { i ->
            fridgeItemRepository.save(
                FridgeItemEntity(
                    templateId = i.templateId?.let { templateIdMap[it] },
                    name = i.name,
                    brand = i.brand,
                    category = i.category,
                    zone = i.zone,
                    quantity = i.quantity.toScale3(),
                    initialQuantity = i.initialQuantity.toScale3(),
                    unit = i.unit,
                    price = i.price.toMoney(),
                    currency = i.currency,
                    nutritionBasis = i.nutritionBasis,
                    nutrition = i.nutrition.toEmbeddable(),
                    purchasedAt = i.purchasedAt,
                    expiresAt = i.expiresAt,
                    openedAt = i.openedAt,
                    notes = i.notes,
                    createdAt = i.createdAt,
                    updatedAt = i.updatedAt,
                )
            )
        }
        val itemIdMap = bundle.items.zip(savedItems).associate { (dto, entity) -> dto.id to entity.id }

        for (d in bundle.diaryDays) {
            val day = DiaryDayEntity(
                date = d.date,
                status = d.status,
                calorieGoalSnapshot = d.calorieGoalSnapshot,
                proteinGoalG = d.proteinGoalG.toScale2(),
                fatGoalG = d.fatGoalG.toScale2(),
                carbsGoalG = d.carbsGoalG.toScale2(),
                totalCaloriesKcal = d.totalCaloriesKcal.toScale2(),
                totalProteinG = d.totalProteinG.toScale2(),
                totalFatG = d.totalFatG.toScale2(),
                totalCarbsG = d.totalCarbsG.toScale2(),
                totalCost = d.totalCost.toMoney(),
                currency = d.currency,
                notes = d.notes,
                archivedAt = d.archivedAt,
                createdAt = d.createdAt,
                updatedAt = d.updatedAt,
            )
            for (e in d.entries) {
                day.entries.add(
                    DiaryEntryEntity(
                        day = day,
                        date = e.date,
                        mealType = e.mealType,
                        fridgeItemId = e.fridgeItemId?.let { itemIdMap[it] },
                        templateId = e.templateId?.let { templateIdMap[it] },
                        name = e.name,
                        category = e.category,
                        quantity = e.quantity.toScale3(),
                        unit = e.unit,
                        caloriesKcal = e.caloriesKcal.toScale2(),
                        proteinG = e.proteinG.toScale2(),
                        fatG = e.fatG.toScale2(),
                        carbsG = e.carbsG.toScale2(),
                        cost = e.cost.toMoney(),
                        currency = e.currency,
                        notes = e.notes,
                        eatenAt = e.eatenAt,
                    )
                )
            }
            diaryDayRepository.save(day)
        }
    }
}
