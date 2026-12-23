package ya.neznau.l4d.template

import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/v1/food-templates")
class TemplateController(
    private val service: TemplateService,
) {
    @GetMapping
    fun list(@RequestParam(required = false) search: String?): List<FoodTemplateDto> = service.list(search)

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(@Valid @RequestBody req: CreateFoodTemplateRequest): FoodTemplateDto = service.create(req)

    @PutMapping("/{id}")
    fun update(@PathVariable id: UUID, @RequestBody req: UpdateFoodTemplateRequest): FoodTemplateDto =
        service.update(id, req)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(@PathVariable id: UUID) = service.delete(id)
}
