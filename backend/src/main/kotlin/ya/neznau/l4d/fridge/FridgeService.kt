package ya.neznau.l4d.fridge

import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import ya.neznau.l4d.common.*
import ya.neznau.l4d.settings.SettingsService
import ya.neznau.l4d.template.CreateFoodTemplateRequest
import ya.neznau.l4d.template.TemplateService
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.Instant
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.util.UUID

@Service
class FridgeService(
    private val repository: FridgeItemRepository,
    private val settingsService: SettingsService,
    private val templateService: TemplateService,
) {
    @Transactional(readOnly = true)
    fun list(
        search: String?,
        status: ExpiryStatus?,
        category: FoodCategory?,
        zone: StorageZone?,
        sortBy: String?,
        sortDir: String?,
    ): List<FridgeItemDto> {
        val settings = settingsService.getEntity()
        val today = LocalDate.now()
        val needle = search?.trim()?.lowercase()?.ifEmpty { null }

        var items = repository.findAll()
            .map { it.toDto(today, settings.dangerThresholdDays, settings.warningThresholdDays) }

        if (needle != null) {
            items = items.filter {
                it.name.lowercase().contains(needle) ||
                    (it.brand?.lowercase()?.contains(needle) == true) ||
                    (it.notes?.lowercase()?.contains(needle) == true)
            }
        }
        if (status != null) {
            items = items.filter { it.status == status }
        }
        if (category != null) {
            items = items.filter { it.category == category }
        }
        if (zone != null) {
            items = items.filter { it.zone == zone }
        }

        val comparator: Comparator<FridgeItemDto> = when (sortBy?.lowercase()) {
            "name" -> compareBy(String.CASE_INSENSITIVE_ORDER) { it.name }
            "price" -> compareBy { it.price }
            "quantity" -> compareBy { it.quantity }
            "createdat" -> compareBy { it.createdAt }
            else -> compareBy { it.expiresAt }
        }
        val ordered = if (sortDir?.equals("desc", ignoreCase = true) == true) {
            items.sortedWith(comparator.reversed())
        } else {
            items.sortedWith(comparator)
        }
        return ordered
    }

    @Transactional(readOnly = true)
    fun get(id: UUID): FridgeItemDto {
        val settings = settingsService.getEntity()
        val entity = repository.findById(id).orElseThrow { NotFoundException("Fridge item not found: $id") }
        return entity.toDto(LocalDate.now(), settings.dangerThresholdDays, settings.warningThresholdDays)
    }

    @Transactional
    fun create(req: CreateFridgeItemRequest): FridgeItemDto {
        val settings = settingsService.getEntity()
        val currency = req.currency ?: settings.currency
        val now = Instant.now()

        val resolvedTemplateId = if (req.saveAsTemplate) {
            val shelfLife = req.defaultShelfLifeDays
                ?: ChronoUnit.DAYS.between(req.purchasedAt, req.expiresAt).toInt().coerceAtLeast(1)
            val template = templateService.upsertFromFridgeItem(
                templateId = req.templateId,
                req = CreateFoodTemplateRequest(
                    name = req.name,
                    brand = req.brand,
                    category = req.category,
                    defaultZone = req.zone,
                    defaultUnit = req.unit,
                    defaultQuantity = req.quantity,
                    defaultShelfLifeDays = shelfLife,
                    defaultPrice = req.price,
                    currency = currency,
                    nutritionBasis = req.nutritionBasis,
                    nutrition = req.nutrition,
                    notes = req.notes,
                ),
            )
            template.id
        } else {
            req.templateId
        }

        val entity = FridgeItemEntity(
            templateId = resolvedTemplateId,
            name = req.name.trim(),
            brand = req.brand?.trim()?.ifEmpty { null },
            category = req.category,
            zone = req.zone,
            quantity = req.quantity.toScale3(),
            initialQuantity = req.quantity.toScale3(),
            unit = req.unit,
            price = req.price.toMoney(),
            currency = currency,
            nutritionBasis = req.nutritionBasis,
            nutrition = req.nutrition.toEmbeddable(),
            purchasedAt = req.purchasedAt,
            expiresAt = req.expiresAt,
            openedAt = req.openedAt,
            notes = req.notes?.trim()?.ifEmpty { null },
            createdAt = now,
            updatedAt = now,
        )
        return repository.save(entity).toDto(LocalDate.now(), settings.dangerThresholdDays, settings.warningThresholdDays)
    }

    @Transactional
    fun update(id: UUID, req: UpdateFridgeItemRequest): FridgeItemDto {
        val settings = settingsService.getEntity()
        val entity = repository.findById(id).orElseThrow { NotFoundException("Fridge item not found: $id") }
        req.name?.trim()?.takeIf { it.isNotEmpty() }?.let { entity.name = it }
        req.brand?.let { entity.brand = it.trim().ifEmpty { null } }
        req.category?.let { entity.category = it }
        req.zone?.let { entity.zone = it }
        req.quantity?.let {
            if (it <= 0.0) throw BadRequestException("quantity must be > 0")
            entity.quantity = it.toScale3()
        }
        req.unit?.let { entity.unit = it }
        req.price?.let { entity.price = it.toMoney() }
        req.currency?.let { entity.currency = it }
        req.nutritionBasis?.let { entity.nutritionBasis = it }
        req.nutrition?.let { entity.nutrition = it.toEmbeddable() }
        req.purchasedAt?.let { entity.purchasedAt = it }
        req.expiresAt?.let { entity.expiresAt = it }
        req.openedAt?.let { entity.openedAt = it }
        req.notes?.let { entity.notes = it.trim().ifEmpty { null } }
        entity.updatedAt = Instant.now()
        return repository.save(entity).toDto(LocalDate.now(), settings.dangerThresholdDays, settings.warningThresholdDays)
    }

    @Transactional
    fun consume(id: UUID, amount: Double): FridgeItemDto? {
        if (amount <= 0.0) {
            throw BadRequestException("Consume amount must be > 0")
        }
        val settings = settingsService.getEntity()
        val entity = repository.findById(id).orElseThrow { NotFoundException("Fridge item not found: $id") }
        val remaining = entity.quantity.subtract(amount.toScale3())
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            repository.delete(entity)
            return null
        }
        entity.quantity = remaining
        entity.updatedAt = Instant.now()
        return repository.save(entity).toDto(LocalDate.now(), settings.dangerThresholdDays, settings.warningThresholdDays)
    }

    @Transactional
    fun delete(id: UUID) {
        if (!repository.existsById(id)) {
            throw NotFoundException("Fridge item not found: $id")
        }
        repository.deleteById(id)
    }

    @Transactional(readOnly = true)
    fun summary(): FridgeSummaryDto {
        val settings = settingsService.getEntity()
        val today = LocalDate.now()
        val entities = repository.findAll()

        var expired = 0
        var soon = 0
        var fresh = 0
        var totalValue = BigDecimal.ZERO
        var atRiskValue = BigDecimal.ZERO
        var kcal = 0.0
        var protein = 0.0
        var fat = 0.0
        var carbs = 0.0

        for (item in entities) {
            val dto = item.toDto(today, settings.dangerThresholdDays, settings.warningThresholdDays)
            val ratio = if (item.initialQuantity > BigDecimal.ZERO) {
                item.quantity.divide(item.initialQuantity, 6, RoundingMode.HALF_UP)
            } else {
                BigDecimal.ONE
            }
            val remainingValue = item.price.multiply(ratio).toMoney()
            totalValue = totalValue.add(remainingValue)

            when (dto.status) {
                ExpiryStatus.EXPIRED -> {
                    expired++
                    atRiskValue = atRiskValue.add(remainingValue)
                }
                ExpiryStatus.EXPIRING_SOON -> {
                    soon++
                    atRiskValue = atRiskValue.add(remainingValue)
                }
                ExpiryStatus.FRESH -> fresh++
            }

            val multiplier = nutritionMultiplier(item.quantity.toDouble(), item.unit, item.nutritionBasis)
            kcal += item.nutrition.caloriesKcal.toDouble() * multiplier
            protein += item.nutrition.proteinG.toDouble() * multiplier
            fat += item.nutrition.fatG.toDouble() * multiplier
            carbs += item.nutrition.carbsG.toDouble() * multiplier
        }

        return FridgeSummaryDto(
            totalItems = entities.size,
            expiredCount = expired,
            expiringSoonCount = soon,
            freshCount = fresh,
            totalValue = totalValue.toMoney(),
            atRiskValue = atRiskValue.toMoney(),
            totalCaloriesKcal = kcal,
            totalProteinG = protein,
            totalFatG = fat,
            totalCarbsG = carbs,
            currency = settings.currency,
        )
    }

    private fun nutritionMultiplier(quantity: Double, unit: UnitType, basis: NutritionBasis): Double {
        if (basis == NutritionBasis.PER_UNIT) return quantity
        val baseUnits = when (unit) {
            UnitType.KILOGRAM, UnitType.LITER -> quantity * 1000.0
            else -> quantity
        }
        return baseUnits / 100.0
    }
}
