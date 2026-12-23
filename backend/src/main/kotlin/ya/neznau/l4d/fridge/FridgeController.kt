package ya.neznau.l4d.fridge

import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import ya.neznau.l4d.common.*
import java.util.UUID

@RestController
@RequestMapping("/api/v1/fridge-items")
class FridgeController(
    private val service: FridgeService,
) {
    @GetMapping
    fun list(
        @RequestParam(required = false) search: String?,
        @RequestParam(required = false) status: ExpiryStatus?,
        @RequestParam(required = false) category: FoodCategory?,
        @RequestParam(required = false) zone: StorageZone?,
        @RequestParam(required = false) sortBy: String?,
        @RequestParam(required = false) sortDir: String?,
    ): List<FridgeItemDto> = service.list(search, status, category, zone, sortBy, sortDir)

    @GetMapping("/summary")
    fun summary(): FridgeSummaryDto = service.summary()

    @GetMapping("/{id}")
    fun get(@PathVariable id: UUID): FridgeItemDto = service.get(id)

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(@Valid @RequestBody req: CreateFridgeItemRequest): FridgeItemDto = service.create(req)

    @PutMapping("/{id}")
    fun update(@PathVariable id: UUID, @RequestBody req: UpdateFridgeItemRequest): FridgeItemDto =
        service.update(id, req)

    @PostMapping("/{id}/consume")
    fun consume(
        @PathVariable id: UUID,
        @Valid @RequestBody req: ConsumeFridgeItemRequest,
    ): ResponseEntity<FridgeItemDto> {
        val updated = service.consume(id, req.amount)
        return if (updated == null) {
            ResponseEntity.noContent().build()
        } else {
            ResponseEntity.ok(updated)
        }
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(@PathVariable id: UUID) = service.delete(id)
}
