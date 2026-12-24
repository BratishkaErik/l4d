package ya.neznau.l4d.template

import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import ya.neznau.l4d.common.*
import ya.neznau.l4d.settings.SettingsService
import java.time.Instant
import java.util.UUID

@Service
class TemplateService(
    private val repository: FoodTemplateRepository,
    private val settingsService: SettingsService,
) {
    @Transactional(readOnly = true)
    fun list(search: String?): List<FoodTemplateDto> {
        val normalized = search?.trim()?.ifEmpty { null }
        val items = if (normalized == null) {
            repository.findAllByOrderByUsageCountDescNameAsc()
        } else {
            repository.searchByText(normalized)
        }
        return items.map { it.toDto() }
    }

    @Transactional(readOnly = true)
    fun getEntity(id: UUID): FoodTemplateEntity =
        repository.findById(id).orElseThrow { NotFoundException("Food template not found: $id") }

    @Transactional
    fun create(req: CreateFoodTemplateRequest): FoodTemplateDto {
        val now = Instant.now()
        val defaultCurrency = req.currency ?: settingsService.getEntity().currency
        val entity = FoodTemplateEntity(
            name = req.name.trim(),
            brand = req.brand?.trim()?.ifEmpty { null },
            category = req.category,
            defaultZone = req.defaultZone,
            defaultUnit = req.defaultUnit,
            defaultQuantity = req.defaultQuantity.coerceAtLeast(0.001).toScale3(),
            defaultShelfLifeDays = req.defaultShelfLifeDays.coerceAtLeast(1),
            defaultPrice = req.defaultPrice.toMoney(),
            currency = defaultCurrency,
            nutritionBasis = req.nutritionBasis,
            nutrition = req.nutrition.toEmbeddable(),
            notes = req.notes?.trim()?.ifEmpty { null },
            createdAt = now,
            updatedAt = now,
        )
        return repository.save(entity).toDto()
    }

    @Transactional
    fun update(id: UUID, req: UpdateFoodTemplateRequest): FoodTemplateDto {
        val entity = getEntity(id)
        req.name?.trim()?.takeIf { it.isNotEmpty() }?.let { entity.name = it }
        req.brand?.let { entity.brand = it.trim().ifEmpty { null } }
        req.category?.let { entity.category = it }
        req.defaultZone?.let { entity.defaultZone = it }
        req.defaultUnit?.let { entity.defaultUnit = it }
        req.defaultQuantity?.let { entity.defaultQuantity = it.coerceAtLeast(0.001).toScale3() }
        req.defaultShelfLifeDays?.let { entity.defaultShelfLifeDays = it.coerceAtLeast(1) }
        req.defaultPrice?.let { entity.defaultPrice = it.toMoney() }
        req.currency?.let { entity.currency = it }
        req.nutritionBasis?.let { entity.nutritionBasis = it }
        req.nutrition?.let { entity.nutrition = it.toEmbeddable() }
        req.notes?.let { entity.notes = it.trim().ifEmpty { null } }
        entity.updatedAt = Instant.now()
        return repository.save(entity).toDto()
    }

    @Transactional
    fun delete(id: UUID) {
        if (!repository.existsById(id)) {
            throw NotFoundException("Food template not found: $id")
        }
        repository.deleteById(id)
    }

    @Transactional
    fun upsertFromFridgeItem(
        templateId: UUID?,
        req: CreateFoodTemplateRequest,
    ): FoodTemplateEntity {
        val now = Instant.now()
        val existing = templateId?.let { repository.findById(it).orElse(null) }
            ?: repository.findMatching(req.name.trim(), req.brand?.trim() ?: "").firstOrNull()

        val entity = existing ?: FoodTemplateEntity(
            name = req.name.trim(),
            brand = req.brand?.trim()?.ifEmpty { null },
            category = req.category,
            defaultZone = req.defaultZone,
            defaultUnit = req.defaultUnit,
            defaultQuantity = req.defaultQuantity.coerceAtLeast(0.001).toScale3(),
            defaultShelfLifeDays = req.defaultShelfLifeDays.coerceAtLeast(1),
            defaultPrice = req.defaultPrice.toMoney(),
            currency = req.currency ?: settingsService.getEntity().currency,
            nutritionBasis = req.nutritionBasis,
            nutrition = req.nutrition.toEmbeddable(),
            notes = req.notes?.trim()?.ifEmpty { null },
            createdAt = now,
            updatedAt = now,
        )

        entity.name = req.name.trim()
        entity.brand = req.brand?.trim()?.ifEmpty { null }
        entity.category = req.category
        entity.defaultZone = req.defaultZone
        entity.defaultUnit = req.defaultUnit
        entity.defaultQuantity = req.defaultQuantity.coerceAtLeast(0.001).toScale3()
        entity.defaultShelfLifeDays = req.defaultShelfLifeDays.coerceAtLeast(1)
        entity.defaultPrice = req.defaultPrice.toMoney()
        req.currency?.let { entity.currency = it }
        entity.nutritionBasis = req.nutritionBasis
        entity.nutrition = req.nutrition.toEmbeddable()
        entity.usageCount += 1
        entity.lastUsedAt = now
        entity.updatedAt = now
        return repository.save(entity)
    }
}
